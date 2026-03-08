// Test Vonage Credentials
// Run this to verify your credentials are working

const VONAGE_API_KEY = 'bda4c3eb';
const VONAGE_API_SECRET = 'LU9gczAw(M$IEG@6SC'; // Your actual secret

console.log('Testing Vonage Credentials...');
console.log('API Key:', VONAGE_API_KEY);
console.log('API Secret Length:', VONAGE_API_SECRET.length);
console.log('API Secret contains special chars:', /[()$@]/.test(VONAGE_API_SECRET));

// Test with fetch
async function testVonage() {
  try {
    const response = await fetch('https://rest.nexmo.com/account/get-balance?api_key=' + VONAGE_API_KEY + '&api_secret=' + encodeURIComponent(VONAGE_API_SECRET), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    console.log('Balance Check Response:', data);
    
    if (data.value) {
      console.log('✅ Credentials are VALID! Balance:', data.value);
    } else {
      console.log('❌ Credentials are INVALID:', data);
    }
  } catch (error) {
    console.error('❌ Error testing credentials:', error);
  }
}

testVonage();
