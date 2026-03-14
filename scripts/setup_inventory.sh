#!/usr/bin/env bash
set -e

# Install Node.js 18.x (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install PostgreSQL and create movies DB (per project: inventory-vm has inventory-app + movies DB)
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';" || true
sudo -u postgres psql -c "CREATE DATABASE movies;" || true

# Install app dependencies
cd /home/vagrant/srcs/inventory-app && npm install

echo "Inventory VM setup done. Run: pm2 start server.js --name inventory_app"
