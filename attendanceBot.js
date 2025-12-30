// attendanceBot.js
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const moment = require('moment');
const config = require('./config/default.json');
const delay = require('./utils/delay');
const log = require('./utils/logger');

class WhatsAppAttendanceBot {
  constructor() {
    this.client = new Client({
      authStrategy: new LocalAuth({ clientId: 'attendance-bot' }),
      puppeteer: {
        headless: false,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      },
    });

    this.sendDelayMs = Number(config?.whatsapp?.sendDelayMs) || 5000;
  }

  async initialize() {
    log('🚀 Initializing WhatsApp client...');

    this.client.on('qr', (qr) => {
      qrcode.generate(qr, { small: true });
      log('📱 QR code generated. Please scan it with your phone.');
    });

    this.client.on('ready', () => {
      log('✅ WhatsApp client is ready!');
      this.processAttendance();
    });

    this.client.on('auth_failure', (msg) => {
      log(`❌ Auth failure: ${msg}`, true);
    });

    this.client.on('disconnected', (reason) => {
      log(`⚠️ Disconnected: ${reason}`, true);
    });

    try {
      await this.client.initialize();
    } catch (err) {
      log(`❌ Initialization error: ${err.message}`, true);
    }
  }

  pickTemplate(type) {
    const w = config.whatsapp || {};
    const maps = {
      daily: w.dailyTemplates,
      monthly: w.monthlyTemplates,
      payment: w.paymentTemplates,
      exam: w.examDegreeTemplates,
    };
    const fallback = {
      daily: w.messageTemplate,
      monthly: w.monthlyTemplate,
      payment: w.paymentTemplate,
      exam: w.examDegreeTemplate,
    };
    const arr = maps[type];
    if (Array.isArray(arr) && arr.length) {
      const idx = Math.floor(Math.random() * arr.length);
      return arr[idx];
    }
    return fallback[type] || '';
  }

  baseReplacements(text) {
    const date = moment().format('YYYY-MM-DD');
    return text
      .replaceAll('{date}', date)
      .replaceAll('{schoolName}', config.school.name);
  }

  addNoisePrefixSuffix(text) {
    const emojiSet = [
      '📢',
      '📌',
      '📝',
      '⚠️',
      '🔔',
      '🎓',
      '📊',
      '🏆',
      '⭐',
      '✨',
    ];
    const emoji = emojiSet[Math.floor(Math.random() * emojiSet.length)];
    const invisible = '\u200B'.repeat(Math.floor(Math.random() * 3) + 1);
    const randomHash = Math.floor(Math.random() * 999)
      .toString()
      .padStart(3, '0');
    return `${emoji} ${text}${invisible} #${randomHash}`;
  }

  generatePersonalizedMessage(student) {
    const isMonthly = student.absentCount != null;
    const tpl = this.pickTemplate(isMonthly ? 'monthly' : 'daily');

    let msg = tpl
      .replaceAll('{studentName}', student.studentName)
      .replaceAll('{className}', student.className);

    if (isMonthly) {
      msg = msg.replaceAll('{absentCount}', String(student.absentCount));
    }

    msg = this.baseReplacements(msg);
    return this.addNoisePrefixSuffix(msg);
  }

  generateExamDegreeMessage(student) {
    const tpl = this.pickTemplate('exam');
    let msg = tpl
      .replaceAll('{studentName}', student.studentName)
      .replaceAll('{obtainedScore}', String(student.obtainedScore))
      .replaceAll('{totalScore}', String(student.totalScore))
      .replaceAll('{subjectName}', student.subjectName);

    msg = this.baseReplacements(msg);
    return this.addNoisePrefixSuffix(msg);
  }

  generatePaymentMessage(r) {
    const tpl = this.pickTemplate('payment');
    let msg = tpl
      .replaceAll('{studentName}', r.studentName)
      .replaceAll('{month}', String(r.month))
      .replaceAll('{year}', String(r.year));

    msg = this.baseReplacements(msg);
    return this.addNoisePrefixSuffix(msg);
  }

  async sendNotification(number, message) {
    try {
      const chatId = number.includes('@c.us') ? number : `${number}@c.us`;
      await this.client.sendMessage(chatId, message);
      log(`✅ Sent to ${number}: ${message}`);
      await delay(this.sendDelayMs); // 5 ثواني (من config)
    } catch (err) {
      log(`❌ Error sending to ${number}: ${err.message}`, true);
    }
  }

  async sendBulkNotifications(students) {
    for (const s of students) {
      const msg = this.generatePersonalizedMessage(s);
      await this.sendNotification(s.parentNumber, msg);
    }
  }

  async sendPaymentReminders(reminders) {
    for (const r of reminders) {
      const msg = this.generatePaymentMessage(r);
      await this.sendNotification(r.parentNumber, msg);
    }
  }

  async sendExamDegrees(examResults) {
    for (const result of examResults) {
      const msg = this.generateExamDegreeMessage(result);
      await this.sendNotification(result.parentNumber, msg);
    }
  }

  async loadDummyAttendanceData() {
    return [];
  }

  async processAttendance() {
    try {
      const absentStudents = await this.loadDummyAttendanceData();
      await this.sendBulkNotifications(absentStudents);
      log('🎉 Finished sending attendance notifications.');
    } catch (err) {
      log(`❌ Attendance process error: ${err.message}`, true);
    }
  }
}

module.exports = WhatsAppAttendanceBot;
