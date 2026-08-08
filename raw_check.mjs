const SAFEPAY_SECRET_KEY = 'cf14ee49e0e2425e5a52eee5e22446b8b4c91e43f8e56335ba0604ecac2b501a';
const url = 'https://sandbox.api.getsafepay.com/reporter/api/v1/payments/track_4f31fd48-c710-4428-aa45-a4f0fb608e70';

const res = await fetch(url, {
  method: 'GET',
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'x-sfpy-merchant-secret': SAFEPAY_SECRET_KEY,
  },
});
console.log('STATUS:', res.status);
const text = await res.text();
console.log('BODY:', text);
