const { makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const { Boom } = require('@hapi/boom');

async function startBot() {
    // Menyimpan sesi login agar tidak perlu scan QR terus-menerus
    const { state, saveCreats } = await useMultiFileAuthState('auth_info_baileys');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false // Kita akan cetak manual menggunakan qrcode-terminal
    });

    // Menampilkan QR Code di Terminal
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;
        if (qr) {
            qrcode.generate(qr, { small: true });
            console.log('[-] Silakan scan QR code di atas menggunakan WhatsApp Anda.');
        }
        
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error instanceof Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('[-] Koneksi terputus. Mengubungkan kembali...', shouldReconnect);
            if (shouldReconnect) {
                startBot();
            }
        } else if (connection === 'open') {
            console.log('[+] Bot WhatsApp Berhasil Terhubung!');
        }
    });

    // Menyimpan kredensial jika ada perubahan
    sock.ev.on('creds.update', saveCreats);

    // Membaca dan membalas pesan masuk
    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return; // Abaikan jika pesan kosong atau dari bot sendiri

        const from = msg.key.remoteJid;
        const type = Object.keys(msg.message)[0];
        
        // Mengambil teks dari pesan teks biasa atau extended text
        const body = (type === 'conversation') ? msg.message.conversation : 
                     (type === 'extendedTextMessage') ? msg.message.extendedTextMessage.text : '';

        // Fitur Command Simpel
        if (body.startsWith('.ping')) {
            await sock.sendMessage(from, { text: 'Pong! 🏓' });
        }
        
        if (body.startsWith('.halo')) {
            await sock.sendMessage(from, { text: 'Halo! Saya adalah bot WA yang berjalan di Termux.' });
        }
    });
}

startBot();
