import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Picker } from 'react-native';
import { BacktestingEngine, BacktestConfig, BacktestResult } from '../services/backtesting';

const BacktestScreen = () => {
  const [symbol, setSymbol] = useState('bitcoin');
  const [startDate, setStartDate] = useState('2024-01-01');
  const [endDate, setEndDate] = useState('2024-12-31');
  const [initialAmount, setInitialAmount] = useState('1000');
  const [strategy, setStrategy] = useState<'buy_hold' | 'sma_crossover' | 'rsi_strategy'>('buy_hold');
  const [results, setResults] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backtestingEngine = new BacktestingEngine();

  const runBacktest = async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    
    try {
      const config: BacktestConfig = {
        symbol,
        startDate,
        endDate,
        initialAmount: parseFloat(initialAmount),
        strategy,
        parameters: {
          shortSMA: 10,
          longSMA: 30,
          rsiPeriod: 14,
          rsiOverbought: 70,
          rsiOversold: 30,
        },
      };

      const backtestResults = await backtestingEngine.runBacktest(config);
      setResults(backtestResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during backtesting');
    } finally {
      setLoading(false);
    }
  };

  const getStrategyDescription = (strategy: string) => {
    switch (strategy) {
      case 'buy_hold':
        return 'Buy and hold the asset for the entire period';
      case 'sma_crossover':
        return 'Buy when short SMA crosses above long SMA, sell when it crosses below';
      case 'rsi_strategy':
        return 'Buy when RSI < 30 (oversold), sell when RSI > 70 (overbought)';
      default:
        return '';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Backtest Strategy</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Cryptocurrency:</Text>
        <TextInput
          style={styles.input}
          value={symbol}
          onChangeText={setSymbol}
          placeholder="e.g., bitcoin"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Strategy:</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={strategy}
            onValueChange={(itemValue) => setStrategy(itemValue)}
            style={styles.picker}
          >
            <Picker.Item label="Buy & Hold" value="buy_hold" />
            <Picker.Item label="SMA Crossover" value="sma_crossover" />
            <Picker.Item label="RSI Strategy" value="rsi_strategy" />
          </Picker>
        </View>
        <Text style={styles.strategyDescription}>
          {getStrategyDescription(strategy)}
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Start Date:</Text>
        <TextInput
          style={styles.input}
          value={startDate}
          onChangeText={setStartDate}
          placeholder="YYYY-MM-DD"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>End Date:</Text>
        <TextInput
          style={styles.input}
          value={endDate}
          onChangeText={setEndDate}
          placeholder="YYYY-MM-DD"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Initial Amount ($):</Text>
        <TextInput
          style={styles.input}
          value={initialAmount}
          onChangeText={setInitialAmount}
          placeholder="1000"
          keyboardType="numeric"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={runBacktest}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Running Backtest...' : 'Run Backtest'}
        </Text>
      </TouchableOpacity>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {results && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>Backtest Results</Text>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Initial Value:</Text>
            <Text style={styles.resultValue}>${results.initialValue.toFixed(2)}</Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Final Value:</Text>
            <Text style={styles.resultValue}>${results.finalValue.toFixed(2)}</Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Total Return:</Text>
            <Text style={[
              styles.resultValue,
              { color: results.totalReturn >= 0 ? 'green' : 'red' }
            ]}>
              {results.totalReturn.toFixed(2)}%
            </Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Max Drawdown:</Text>
            <Text style={[styles.resultValue, { color: 'red' }]}>
              {results.maxDrawdown.toFixed(2)}%
            </Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Sharpe Ratio:</Text>
            <Text style={styles.resultValue}>{results.sharpeRatio.toFixed(2)}</Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Total Trades:</Text>
            <Text style={styles.resultValue}>{results.trades}</Text>
          </View>
          
          <View style={styles.resultItem}>
            <Text style={styles.resultLabel}>Win Rate:</Text>
            <Text style={styles.resultValue}>{results.winRate.toFixed(1)}%</Text>
          </View>

          <View style={styles.performanceNote}>
            <Text style={styles.performanceNoteText}>
              Note: This backtest uses historical data from CoinGecko API. 
              Past performance does not guarantee future results.
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
  },
  picker: {
    height: 50,
  },
  strategyDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 16,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#c62828',
    fontSize: 14,
  },
  resultsContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  resultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  resultLabel: {
    fontSize: 16,
    color: '#666',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  performanceNote: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  performanceNoteText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

export default BacktestScreen;

