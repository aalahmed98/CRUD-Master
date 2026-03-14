#!/usr/bin/env bash
set -e

# Install Node.js 18.x (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install app dependencies
cd /home/vagrant/srcs/api-gateway && npm install

echo "Gateway VM setup done. Run: pm2 start server.js --name gateway_app"
