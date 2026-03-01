import axios from 'axios';

export const sendSMS = async (customerPhone: string, message: string) => {
  try {
    const config = {
      params: {
        phone: customerPhone.replace(/^0/, '84'),
        from: process.env.SMS_FROM,
        sms: message,
        u: process.env.SMS_USER,
        pwd: process.env.SMS_PASSWORD,
      },
    };

    await axios.get(process.env.SMS_ENDPOINT, config);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.log(error);
  }
};
