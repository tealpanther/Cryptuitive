import { getCoinMarketChart } from '../api/coingecko';

export interface BacktestConfig {
  symbol: string;
  startDate: string;
  endDate: string;
  initialAmount: number;
  strategy: 'buy_hold' | 'sma_crossover' | 'rsi_strategy';
  parameters?: {
    shortSMA?: number;
    longSMA?: number;
    rsiPeriod?: number;
    rsiOverbought?: number;
    rsiOversold?: number;
  };
}

export interface BacktestResult {
  initialValue: number;
  finalValue: number;
  totalReturn: number;
  maxDrawdown: number;
  sharpeRatio: number;
  trades: number;
  winRate: number;
  dailyReturns: number[];
  equity: number[];
  dates: string[];
}

export interface Trade {
  date: string;
  type: 'buy' | 'sell';
  price: number;
  quantity: number;
  value: number;
}

export class BacktestingEngine {
  private priceData: { date: string; price: number }[] = [];
  private trades: Trade[] = [];
  private equity: number[] = [];
  private dailyReturns: number[] = [];

  async runBacktest(config: BacktestConfig): Promise<BacktestResult> {
    // Fetch historical price data
    await this.fetchPriceData(config.symbol, config.startDate, config.endDate);
    
    if (this.priceData.length === 0) {
      throw new Error('No price data available for the specified period');
    }

    // Reset state
    this.trades = [];
    this.equity = [];
    this.dailyReturns = [];

    // Run the selected strategy
    switch (config.strategy) {
      case 'buy_hold':
        return this.buyHoldStrategy(config);
      case 'sma_crossover':
        return this.smaCrossoverStrategy(config);
      case 'rsi_strategy':
        return this.rsiStrategy(config);
      default:
        throw new Error('Unknown strategy');
    }
  }

  private async fetchPriceData(symbol: string, startDate: string, endDate: string) {
    try {
      const startTime = new Date(startDate).getTime();
      const endTime = new Date(endDate).getTime();
      const days = Math.ceil((endTime - startTime) / (1000 * 60 * 60 * 24));
      
      const marketChart = await getCoinMarketChart(symbol, days.toString());
      
      if (marketChart && marketChart.prices) {
        this.priceData = marketChart.prices.map((price: [number, number]) => ({
          date: new Date(price[0]).toISOString().split('T')[0],
          price: price[1],
        }));
      }
    } catch (error) {
      console.error('Error fetching price data:', error);
      this.priceData = [];
    }
  }

  private buyHoldStrategy(config: BacktestConfig): BacktestResult {
    const startPrice = this.priceData[0].price;
    const endPrice = this.priceData[this.priceData.length - 1].price;
    
    const quantity = config.initialAmount / startPrice;
    const finalValue = quantity * endPrice;
    
    // Calculate equity curve
    this.equity = this.priceData.map(data => (quantity * data.price));
    
    // Calculate daily returns
    this.dailyReturns = this.equity.slice(1).map((value, index) => 
      (value - this.equity[index]) / this.equity[index]
    );

    const totalReturn = ((finalValue - config.initialAmount) / config.initialAmount) * 100;
    const maxDrawdown = this.calculateMaxDrawdown();
    const sharpeRatio = this.calculateSharpeRatio();

    return {
      initialValue: config.initialAmount,
      finalValue,
      totalReturn,
      maxDrawdown,
      sharpeRatio,
      trades: 2, // Buy at start, sell at end
      winRate: totalReturn > 0 ? 100 : 0,
      dailyReturns: this.dailyReturns,
      equity: this.equity,
      dates: this.priceData.map(d => d.date),
    };
  }

  private smaCrossoverStrategy(config: BacktestConfig): BacktestResult {
    const shortPeriod = config.parameters?.shortSMA || 10;
    const longPeriod = config.parameters?.longSMA || 30;
    
    const shortSMA = this.calculateSMA(shortPeriod);
    const longSMA = this.calculateSMA(longPeriod);
    
    let position = 0;
    let cash = config.initialAmount;
    let totalTrades = 0;
    let winningTrades = 0;
    
    this.equity = [];
    
    for (let i = longPeriod; i < this.priceData.length; i++) {
      const currentPrice = this.priceData[i].price;
      const prevShortSMA = shortSMA[i - 1];
      const prevLongSMA = longSMA[i - 1];
      const currentShortSMA = shortSMA[i];
      const currentLongSMA = longSMA[i];
      
      // Buy signal: short SMA crosses above long SMA
      if (prevShortSMA <= prevLongSMA && currentShortSMA > currentLongSMA && position === 0) {
        position = cash / currentPrice;
        cash = 0;
        totalTrades++;
        
        this.trades.push({
          date: this.priceData[i].date,
          type: 'buy',
          price: currentPrice,
          quantity: position,
          value: position * currentPrice,
        });
      }
      // Sell signal: short SMA crosses below long SMA
      else if (prevShortSMA >= prevLongSMA && currentShortSMA < currentLongSMA && position > 0) {
        const sellValue = position * currentPrice;
        if (sellValue > this.trades[this.trades.length - 1].value) {
          winningTrades++;
        }
        
        cash = sellValue;
        position = 0;
        totalTrades++;
        
        this.trades.push({
          date: this.priceData[i].date,
          type: 'sell',
          price: currentPrice,
          quantity: position,
          value: sellValue,
        });
      }
      
      const portfolioValue = cash + (position * currentPrice);
      this.equity.push(portfolioValue);
    }
    
    // Close any remaining position
    if (position > 0) {
      const finalPrice = this.priceData[this.priceData.length - 1].price;
      cash = position * finalPrice;
      position = 0;
    }
    
    const finalValue = cash;
    const totalReturn = ((finalValue - config.initialAmount) / config.initialAmount) * 100;
    const maxDrawdown = this.calculateMaxDrawdown();
    const sharpeRatio = this.calculateSharpeRatio();
    const winRate = totalTrades > 0 ? (winningTrades / (totalTrades / 2)) * 100 : 0;

    return {
      initialValue: config.initialAmount,
      finalValue,
      totalReturn,
      maxDrawdown,
      sharpeRatio,
      trades: totalTrades,
      winRate,
      dailyReturns: this.dailyReturns,
      equity: this.equity,
      dates: this.priceData.slice(longPeriod).map(d => d.date),
    };
  }

  private rsiStrategy(config: BacktestConfig): BacktestResult {
    const rsiPeriod = config.parameters?.rsiPeriod || 14;
    const overbought = config.parameters?.rsiOverbought || 70;
    const oversold = config.parameters?.rsiOversold || 30;
    
    const rsi = this.calculateRSI(rsiPeriod);
    
    let position = 0;
    let cash = config.initialAmount;
    let totalTrades = 0;
    let winningTrades = 0;
    
    this.equity = [];
    
    for (let i = rsiPeriod + 1; i < this.priceData.length; i++) {
      const currentPrice = this.priceData[i].price;
      const currentRSI = rsi[i];
      
      // Buy signal: RSI crosses below oversold level
      if (currentRSI < oversold && position === 0) {
        position = cash / currentPrice;
        cash = 0;
        totalTrades++;
        
        this.trades.push({
          date: this.priceData[i].date,
          type: 'buy',
          price: currentPrice,
          quantity: position,
          value: position * currentPrice,
        });
      }
      // Sell signal: RSI crosses above overbought level
      else if (currentRSI > overbought && position > 0) {
        const sellValue = position * currentPrice;
        if (sellValue > this.trades[this.trades.length - 1].value) {
          winningTrades++;
        }
        
        cash = sellValue;
        position = 0;
        totalTrades++;
        
        this.trades.push({
          date: this.priceData[i].date,
          type: 'sell',
          price: currentPrice,
          quantity: position,
          value: sellValue,
        });
      }
      
      const portfolioValue = cash + (position * currentPrice);
      this.equity.push(portfolioValue);
    }
    
    // Close any remaining position
    if (position > 0) {
      const finalPrice = this.priceData[this.priceData.length - 1].price;
      cash = position * finalPrice;
      position = 0;
    }
    
    const finalValue = cash;
    const totalReturn = ((finalValue - config.initialAmount) / config.initialAmount) * 100;
    const maxDrawdown = this.calculateMaxDrawdown();
    const sharpeRatio = this.calculateSharpeRatio();
    const winRate = totalTrades > 0 ? (winningTrades / (totalTrades / 2)) * 100 : 0;

    return {
      initialValue: config.initialAmount,
      finalValue,
      totalReturn,
      maxDrawdown,
      sharpeRatio,
      trades: totalTrades,
      winRate,
      dailyReturns: this.dailyReturns,
      equity: this.equity,
      dates: this.priceData.slice(rsiPeriod + 1).map(d => d.date),
    };
  }

  private calculateSMA(period: number): number[] {
    const sma: number[] = [];
    
    for (let i = 0; i < this.priceData.length; i++) {
      if (i < period - 1) {
        sma.push(0);
      } else {
        const sum = this.priceData.slice(i - period + 1, i + 1)
          .reduce((acc, data) => acc + data.price, 0);
        sma.push(sum / period);
      }
    }
    
    return sma;
  }

  private calculateRSI(period: number): number[] {
    const rsi: number[] = [];
    const gains: number[] = [];
    const losses: number[] = [];
    
    for (let i = 1; i < this.priceData.length; i++) {
      const change = this.priceData[i].price - this.priceData[i - 1].price;
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }
    
    for (let i = 0; i < gains.length; i++) {
      if (i < period - 1) {
        rsi.push(50);
      } else {
        const avgGain = gains.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
        const avgLoss = losses.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
        
        if (avgLoss === 0) {
          rsi.push(100);
        } else {
          const rs = avgGain / avgLoss;
          rsi.push(100 - (100 / (1 + rs)));
        }
      }
    }
    
    return [50, ...rsi]; // Add initial value for alignment
  }

  private calculateMaxDrawdown(): number {
    let maxDrawdown = 0;
    let peak = this.equity[0];
    
    for (const value of this.equity) {
      if (value > peak) {
        peak = value;
      }
      
      const drawdown = ((peak - value) / peak) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
    
    return -maxDrawdown;
  }

  private calculateSharpeRatio(): number {
    if (this.dailyReturns.length === 0) return 0;
    
    const avgReturn = this.dailyReturns.reduce((a, b) => a + b, 0) / this.dailyReturns.length;
    const variance = this.dailyReturns.reduce((acc, ret) => acc + Math.pow(ret - avgReturn, 2), 0) / this.dailyReturns.length;
    const stdDev = Math.sqrt(variance);
    
    return stdDev === 0 ? 0 : (avgReturn / stdDev) * Math.sqrt(365); // Annualized
  }
}

