#!/usr/bin/env bash
set -e

# Install Node.js 18.x (NodeSource)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Install PostgreSQL and create orders DB (per project: billing-vm has billing-app + orders DB + RabbitMQ)
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';" || true
sudo -u postgres psql -c "CREATE DATABASE orders;" || true

# Install RabbitMQ (per project: RabbitMQ lives on billing-vm)
sudo apt-get install -y rabbitmq-server
sudo systemctl start rabbitmq-server
sudo systemctl enable rabbitmq-server
# Allow gateway-vm to connect: create user (guest only works from localhost)
sudo rabbitmqctl add_user appuser apppassword 2>/dev/null || true
sudo rabbitmqctl set_permissions -p / appuser ".*" ".*" ".*" 2>/dev/null || true

# Install app dependencies
cd /home/vagrant/srcs/billing-app && npm install

echo "Billing VM setup done. Use RABBITMQ_URL=amqp://localhost and run: pm2 start server.js --name billing_app"
