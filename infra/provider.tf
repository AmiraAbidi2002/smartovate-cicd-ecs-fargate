terraform {
  required_version = ">= 1.5.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  description = "Region AWS utilisee pour tout le projet"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Prefixe utilise pour nommer toutes les ressources"
  type        = string
  default     = "smartovate"
}

variable "container_port" {
  description = "Port sur lequel l'application Rassed ecoute (voir server.js)"
  type        = number
  default     = 3000
}

variable "image_tag" {
  description = "Tag de l'image Docker a deployer (SHA court du commit, ex: 43ef7da7). A fournir avec -var lors de terraform apply."
  type        = string
}

variable "desired_count" {
  description = "Nombre de taches ECS a maintenir (2 = haute disponibilite, US 3.2). Mettre a 0 pour suspendre la facturation Fargate."
  type        = number
  default     = 2
}
