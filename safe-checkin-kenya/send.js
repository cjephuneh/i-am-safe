require('dotenv').config({ path: __dirname + '/../.env' });

// VONAGE_API_KEY=bda4c3eb
// VONAGE_APPLICATION_ID=bfa65738-538b-4c34-8094-574f4038d9da
// VONAGE_API_SECRET="LU9gczAw(M$IEG@6SC"
// VONAGE_BRAND_NAME=SafeCheckin

const VONAGE_API_KEY = 'bda4c3eb';
const VONAGE_API_SECRET = 'LU9gczAw(M$IEG@6SC';
const SMS_TO_NUMBER = '+254708419386';
const SMS_SENDER_ID = 'Vonage';

const { Vonage } = require('@vonage/server-sdk');

const vonage = new Vonage({
  apiKey: VONAGE_API_KEY,
  apiSecret: VONAGE_API_SECRET,
});

vonage.sms.send({
  to: SMS_TO_NUMBER,
  from: SMS_SENDER_ID,
  text: 'A text message sent using the Vonage SMS API',
})
  .then((resp) => {
    console.log('Message sent successfully');
    console.log(resp);
  })
  .catch((err) => {
    console.log('There was an error sending the messages.');
    console.error(err);
  });