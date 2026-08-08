import Safepay from '@sfpy/node-core';

const SAFEPAY_SECRET_KEY = 'cf14ee49e0e2425e5a52eee5e22446b8b4c91e43f8e56335ba0604ecac2b501a';
const safepay = new Safepay(SAFEPAY_SECRET_KEY, { authType: 'secret', host: 'https://sandbox.api.getsafepay.com' });

try {
  const res = await safepay.reporter.payments.fetch('track_4f31fd48-c710-4428-aa45-a4f0fb608e70');
  console.log('SUCCESS:');
  console.log(JSON.stringify(res, null, 2));
} catch (err) {
  console.log('ERROR:');
  console.log(err?.message);
  console.log(err?.response?.data ? JSON.stringify(err.response.data, null, 2) : err);
}
