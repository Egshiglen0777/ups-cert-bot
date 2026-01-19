const { Telegraf } = require('telegraf');
const axios = require('axios');
const PDFDocument = require('pdfkit');
const fs = require('fs');

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

const UPS_SOL_WALLET = process.env.UPS_SOL_WALLET;
const MIN_SOL = parseFloat(process.env.MIN_SOL) || 0;
const SOLSCAN_API_KEY = process.env.SOLSCAN_API_KEY;

bot.start((ctx) => ctx.reply('Welcome to United Paws Shelter! Send me a Solana transaction signature to get your certificate.'));

bot.on('text', async (ctx) => {
  const txSignature = ctx.message.text.trim();
  
  try {
    const response = await axios.get(`https://api.solscan.io/transaction/${txSignature}`, {
      headers: { 'X-API-KEY': SOLSCAN_API_KEY }
    });
    const txData = response.data;

    if (txData.success) {
      const instructions = txData.parsedInstruction;
      const transfer = instructions.find(inst => inst.type === 'transfer' && inst.destination === UPS_SOL_WALLET);

      if (transfer && parseFloat(transfer.amount) >= MIN_SOL) {
        ctx.reply('Transaction verified! Please send me your name and the dog you adopted (Baawgai, Sharkow, or Zuzu).');
        ctx.wizard = { txSignature };
      } else {
        ctx.reply('Transaction found, but it doesn’t seem to be a valid donation. Please check and try again.');
      }
    } else {
      ctx.reply('Transaction not found or Solscan error. Please try again later.');
    }
  } catch (error) {
    console.error('Solscan API error:', error);
    ctx.reply('Error checking transaction. Please try again later.');
  }
});

// The rest of your code remains the same as before
