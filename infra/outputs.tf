output "alb_dns_name" {
  description = "Nom de domaine DNS de l'ALB - c'est l'URL pour acceder a l'application (US 3.2)"
  value       = aws_lb.main.dns_name
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  value = aws_ecs_service.app.name
}

output "efs_file_system_id" {
  value = aws_efs_file_system.rassed_data.id
}
