const { Telegraf } = require('telegraf');
const axios = require('axios');
const PDFDocument = require('pdfkit');
const fs = require('fs');

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

const UPS_SOL_WALLET = process.env.UPS_SOL_WALLET;
const MIN_SOL = parseFloat(process.env.MIN_SOL) || 0;

bot.start((ctx) => ctx.reply('Welcome to United Paws Shelter! Send me a Solana transaction signature to get your certificate.'));

bot.on('text', async (ctx) => {
  const txSignature = ctx.message.text.trim();
  
  // Check Solscan for the transaction
  try {
    const response = await axios.get(`https://api.solscan.io/transaction/${txSignature}`);
    const txData = response.data;

    if (txData.success) {
      const instructions = txData.parsedInstruction;
      const transfer = instructions.find(inst => inst.type === 'transfer' && inst.destination === UPS_SOL_WALLET);

      if (transfer && parseFloat(transfer.amount) >= MIN_SOL) {
        // Valid donation transaction
        ctx.reply('Transaction verified! Please send me your name and the dog you adopted (Baawgai, Sharkow, or Zuzu).');
        
        ctx.wizard = { txSignature }; // Store the signature to generate the PDF later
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

bot.on('text', async (ctx) => {
  if (ctx.wizard && ctx.wizard.txSignature) {
    const { txSignature } = ctx.wizard;
    const donorName = ctx.message.text.trim();
    
    // Ask for the dog's name
    ctx.reply('Great! Now tell me which dog: Baawgai, Sharkow, or Zuzu?');
    
    ctx.wizard.donorName = donorName;
  } else if (ctx.wizard && ctx.wizard.donorName) {
    const dogName = ctx.message.text.trim();
    const { donorName } = ctx.wizard;
    
    // Generate the PDF certificate
    const doc = new PDFDocument();
    const fileName = `UPS_Certificate_${Date.now()}.pdf`;
    const stream = fs.createWriteStream(fileName);

    doc.pipe(stream);
    doc.fontSize(20).text('United Paws Shelter', { align: 'center' });
    doc.fontSize(16).text(`Certificate of Virtual Adoption`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`This certifies that ${donorName} has virtually adopted ${dogName}.`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text('Thank you for supporting our shelter and giving a dog a better life.', { align: 'center' });
    doc.end();

    stream.on('finish', () => {
      ctx.replyWithDocument({ source: fileName });
      fs.unlinkSync(fileName); // Clean up the file after sending
    });

    // Clear wizard state
    ctx.wizard = null;
  }
});

bot.launch();

console.log('UPS Certificate Bot is running...');
