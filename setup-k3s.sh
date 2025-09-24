#!/bin/bash

set -e

echo "Setting up k3s test cluster..."

# Check if running on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "Detected macOS - k3s requires a Linux environment"
    echo "Options for running k3s on macOS:"
    echo ""
    echo "1. Using Docker Desktop with k3d (recommended):"
    echo "   brew install k3d"
    echo "   k3d cluster create test-cluster"
    echo ""
    echo "2. Using Rancher Desktop (includes k3s):"
    echo "   brew install --cask rancher"
    echo ""
    echo "3. Using multipass VM:"
    echo "   brew install multipass"
    echo "   multipass launch --name k3s-vm --cpus 2 --memory 4G --disk 10G"
    echo "   multipass exec k3s-vm -- bash -c 'curl -sfL https://get.k3s.io | sh -'"
    echo ""
    echo "Installing k3d for macOS..."

    # Check if homebrew is installed
    if ! command -v brew &> /dev/null; then
        echo "Homebrew is not installed. Please install it first:"
        echo "/bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
        exit 1
    fi

    # Install k3d if not already installed
    if ! command -v k3d &> /dev/null; then
        echo "Installing k3d..."
        brew install k3d
    else
        echo "k3d is already installed"
    fi

    # Check if Docker is running
    if ! docker info &> /dev/null; then
        echo "Docker is not running. Please start Docker Desktop first."
        exit 1
    fi

    # Create k3s cluster using k3d
    echo "Creating k3s cluster using k3d..."
    k3d cluster create mcp-test-cluster --agents 1 --wait

    # Set kubeconfig
    echo "Setting up kubeconfig..."
    k3d kubeconfig merge mcp-test-cluster --kubeconfig-switch-context

    echo "k3s cluster created successfully!"
    echo ""
    echo "To use kubectl with this cluster:"
    echo "  kubectl get nodes"
    echo ""
    echo "To import Docker images to the cluster:"
    echo "  k3d image import <image-name> -c mcp-test-cluster"
    echo ""
    echo "To delete the cluster when done:"
    echo "  k3d cluster delete mcp-test-cluster"

else
    # Linux installation
    echo "Installing k3s on Linux..."

    # Check if k3s is already installed
    if command -v k3s &> /dev/null; then
        echo "k3s is already installed"
        k3s --version
    else
        echo "Installing k3s..."
        curl -sfL https://get.k3s.io | sh -

        # Wait for k3s to be ready
        echo "Waiting for k3s to start..."
        sudo systemctl enable k3s
        sudo systemctl start k3s
        sleep 10
    fi

    # Set up kubectl access
    mkdir -p ~/.kube
    sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
    sudo chown $USER:$USER ~/.kube/config

    echo "k3s installed successfully!"
    echo ""
    echo "To use kubectl:"
    echo "  kubectl get nodes"
    echo ""
    echo "To import Docker images:"
    echo "  docker save <image> | sudo k3s ctr images import -"
fi

echo ""
echo "Verifying cluster status..."
kubectl get nodes
kubectl get pods --all-namespaces