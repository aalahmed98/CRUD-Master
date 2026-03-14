Vagrant.configure("2") do |config|

    config.vm.box = "ubuntu/jammy64"
  
    # -------------------
    # GATEWAY VM
    # -------------------
    config.vm.define "gateway-vm" do |gateway|
      gateway.vm.hostname = "gateway-vm"
      gateway.vm.network "private_network", ip: "192.168.56.10"
      gateway.vm.synced_folder "./srcs", "/home/vagrant/srcs"

      gateway.vm.provider "virtualbox" do |vb|
        vb.memory = 1024
        vb.cpus = 1
      end
  
      gateway.vm.provision "shell", path: "scripts/setup_gateway.sh"
    end
  
    # -------------------
    # INVENTORY VM
    # -------------------
    config.vm.define "inventory-vm" do |inventory|
      inventory.vm.hostname = "inventory-vm"
      inventory.vm.network "private_network", ip: "192.168.56.11"
      inventory.vm.synced_folder "./srcs", "/home/vagrant/srcs"

      inventory.vm.provider "virtualbox" do |vb|
        vb.memory = 2048
        vb.cpus = 2
      end
  
      inventory.vm.provision "shell", path: "scripts/setup_inventory.sh"
    end
  
    # -------------------
    # BILLING VM
    # -------------------
    config.vm.define "billing-vm" do |billing|
      billing.vm.hostname = "billing-vm"
      billing.vm.network "private_network", ip: "192.168.56.12"
      billing.vm.synced_folder "./srcs", "/home/vagrant/srcs"

      billing.vm.provider "virtualbox" do |vb|
        vb.memory = 2048
        vb.cpus = 2
      end
  
      billing.vm.provision "shell", path: "scripts/setup_billing.sh"
    end
  
  end