resource "aws_efs_file_system" "rassed_data" {
  creation_token   = "${var.project_name}-rassed-data"
  encrypted        = true
  performance_mode = "generalPurpose"
  throughput_mode  = "bursting"

  tags = { Name = "${var.project_name}-rassed-efs" }
}

resource "aws_efs_mount_target" "rassed_data" {
  for_each        = toset(data.aws_subnets.default.ids)
  file_system_id  = aws_efs_file_system.rassed_data.id
  subnet_id       = each.value
  security_groups = [aws_security_group.efs.id]
}

resource "aws_efs_access_point" "rassed_data" {
  file_system_id = aws_efs_file_system.rassed_data.id

  posix_user {
    uid = 1000
    gid = 1000
  }

  root_directory {
    path = "/data"
    creation_info {
      owner_uid   = 1000
      owner_gid   = 1000
      permissions = "755"
    }
  }

  tags = { Name = "${var.project_name}-rassed-data-ap" }
}
