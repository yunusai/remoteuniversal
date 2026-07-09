const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const mqtt = require('mqtt');
const { createClient } = require('@supabase/supabase-js');

// 1. Initialize Supabase (Using the exact URL format we just fixed)
const supabaseUrl = 'https://lkqcpetoigoxehywpcsi.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrcWNwZXRvaWdveGVoeXdwY3NpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM1MDg1MDYsImV4cCI6MjA5OTA4NDUwNn0.vbEyIywWIxATkSbczUbNtaYmprAV_d6Y2rwbD3dgMZk';
const supabase = createClient(supabaseUrl, supabaseKey);

// 2. Initialize MQTT (Using the free public broker you used before)
const mqttClient = mqtt.connect('mqtts://broker.emqx.io:8883');

mqttClient.on('connect', () => {
    console.log('✅ Connected to Secure MQTT Broker');
});
const cmdTopic = 'neuraglass/cmd'; // The ESP32 will listen to this topic

// 3. Initialize WhatsApp Client
const client = new Client({ authStrategy: new LocalAuth() });

client.on('qr', qr => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('NeuraGlass Bot is ready!');
    console.log('Send "!list" or "!transmit [Name]" via WhatsApp.');

    // Optional: Subscribe to a status topic if the ESP32 sends confirmations back
    mqttClient.subscribe('neuraglass/status');
});

client.on('message_create', async message => {
    // Only process text messages
    if (!message.body) return;

    const text = message.body.trim();
    const command = text.toLowerCase();

    // --- FEATURE 1: PULL THE LIST OF SAVED SIGNALS ---
    if (command === '!list') {
        const { data, error } = await supabase.from('ir_signals').select('*');

        if (error || !data || data.length === 0) {
            message.reply('No IR signals saved in the database yet. Add some via the Web Interface.');
            return;
        }

        let replyMsg = '*NeuraGlass Saved Signals:*\n\n';
        data.forEach(sig => {
            replyMsg += `- ${sig.name}\n`;
        });
        replyMsg += '\nType _!transmit [Name]_ to fire one.';
        message.reply(replyMsg);
    }

    // --- FEATURE 2: TRANSMIT A SPECIFIC SIGNAL ---
    else if (command.startsWith('!transmit ')) {
        // Extract the name the user typed after "!transmit "
        const targetName = text.substring(10).trim();

        // Search Supabase for that specific name (case-insensitive)
        const { data, error } = await supabase.from('ir_signals')
            .select('raw_data')
            .ilike('name', targetName)
            .single();

        if (error || !data) {
            message.reply(`❌ Signal "${targetName}" not found in the database.`);
        } else {
            mqttClient.publish('neuraglass/cmd', rawDataString);
            msg.reply(`🔥 SUCCESS: Command sent to NeuraGlass via Secure MQTT!`);
            // mqttClient.publish(cmdTopic, data.raw_data);
            // message.reply(`✅ Transmitting: ${targetName} \nRaw: ${data.raw_data}`);
        }
    }
});

// Optional: Listen for ESP32 confirmations via MQTT and forward to your phone
mqttClient.on('message', (topic, message) => {
    if (topic === 'neuraglass/status') {
        console.log(`Received from ESP32: ${message.toString()}`);
        // Uncomment and add your number if you want direct push alerts without messaging the bot first
        // const myPhoneNumber = '628XXXXXXXXXX@c.us'; 
        // client.sendMessage(myPhoneNumber, `*Hardware Alert:* ${message.toString()}`);
    }
});

client.initialize();