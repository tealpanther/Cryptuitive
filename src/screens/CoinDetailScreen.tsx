import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { getCoinDetails, getCoinMarketChart } from '../api/coingecko';

const CoinDetailScreen = ({ route }: any) => {
  const { coinId } = route.params;
  const [coinDetails, setCoinDetails] = useState<any>(null);
  const [marketChart, setMarketChart] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [details, chart] = await Promise.all([
        getCoinDetails(coinId),
        getCoinMarketChart(coinId),
      ]);
      setCoinDetails(details);
      setMarketChart(chart);
      setLoading(false);
    };
    fetchData();
  }, [coinId]);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (!coinDetails) {
    return (
      <View style={styles.container}>
        <Text>Error loading coin details</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{coinDetails.name}</Text>
      <Text style={styles.symbol}>{coinDetails.symbol?.toUpperCase()}</Text>
      
      <View style={styles.priceContainer}>
        <Text style={styles.priceLabel}>Current Price:</Text>
        <Text style={styles.price}>
          ${coinDetails.market_data?.current_price?.usd?.toFixed(2) || 'N/A'}
        </Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Market Cap:</Text>
          <Text style={styles.statValue}>
            ${coinDetails.market_data?.market_cap?.usd?.toLocaleString() || 'N/A'}
          </Text>
        </View>
        
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>24h Change:</Text>
          <Text style={[
            styles.statValue,
            { color: (coinDetails.market_data?.price_change_percentage_24h || 0) >= 0 ? 'green' : 'red' }
          ]}>
            {coinDetails.market_data?.price_change_percentage_24h?.toFixed(2) || 'N/A'}%
          </Text>
        </View>
      </View>

      <View style={styles.descriptionContainer}>
        <Text style={styles.descriptionTitle}>Description:</Text>
        <Text style={styles.description}>
          {coinDetails.description?.en?.replace(/<[^>]*>/g, '').substring(0, 500) || 'No description available'}
        </Text>
      </View>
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
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  symbol: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  priceContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  statsContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 16,
    color: '#666',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  descriptionContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
});

export default CoinDetailScreen;

