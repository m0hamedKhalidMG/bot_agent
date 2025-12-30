cd ~/whatsappbot

cat > Dockerfile << 'EOF'
FROM node:18-bullseye

# تثبيت Google Chrome الرسمي (Headless)
RUN apt-get update && apt-get install -y wget gnupg && \
    wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor > /usr/share/keyrings/google.gpg && \
    sh -c 'echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google.gpg] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list' && \
    apt-get update && apt-get install -y google-chrome-stable && \
    rm -rf /var/lib/apt/lists/*

# خلي Puppeteer ماينزّلش Chromium لأنه هيستخدم Chrome المُثبّت
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV CHROME_PATH=/usr/bin/google-chrome-stable
ENV TZ=Africa/Cairo

WORKDIR /app

# انسخ ملفات الباكدج الأول لتحسين الكاش
COPY package*.json ./
RUN npm install --omit=dev

# انسخ باقي السورس
COPY . .

# شغّل البوت
CMD ["node", "notificationServer.js"]
EOF
