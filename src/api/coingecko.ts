import axios from 'axios';

const BASE_URL = 'https://api.coingecko.com/api/v3';

export const getCoinList = async () => {
  try {
    const response = await axios.get(`${BASE_URL}/coins/list`);
    return response.data;
  } catch (error) {
    console.error('Error fetching coin list:', error);
    return [];
  }
};

export const getCoinMarketChart = async (coinId: string, days: string = '7', vs_currency: string = 'usd') => {
  try {
    const response = await axios.get(`${BASE_URL}/coins/${coinId}/market_chart`, {
      params: {
        vs_currency,
        days,
      },
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching market chart for ${coinId}:`, error);
    return null;
  }
};

export const getCoinDetails = async (coinId: string) => {
  try {
    const response = await axios.get(`${BASE_URL}/coins/${coinId}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching details for ${coinId}:`, error);
    return null;
  }
};


