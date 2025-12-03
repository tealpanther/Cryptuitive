import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { getCoinList } from '../api/coingecko';

interface Coin {
  id: string;
  symbol: string;
  name: string;
}

const HomeScreen = ({ navigation }: any) => {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCoins = async () => {
      const coinList = await getCoinList();
      setCoins(coinList.slice(0, 50)); // Limit to first 50 coins
      setLoading(false);
    };
    fetchCoins();
  }, []);

  const renderCoinItem = ({ item }: { item: Coin }) => (
    <TouchableOpacity
      style={styles.coinItem}
      onPress={() => navigation.navigate('CoinDetail', { coinId: item.id })}
    >
      <Text style={styles.coinName}>{item.name}</Text>
      <Text style={styles.coinSymbol}>{item.symbol.toUpperCase()}</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Crypto Insights</Text>
      <FlatList
        data={coins}
        renderItem={renderCoinItem}
        keyExtractor={(item) => item.id}
        style={styles.list}
      />
    </View>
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
    marginBottom: 16,
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  coinItem: {
    backgroundColor: 'white',
    padding: 16,
    marginVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coinName: {
    fontSize: 16,
    fontWeight: '500',
  },
  coinSymbol: {
    fontSize: 14,
    color: '#666',
  },
});

export default HomeScreen;

