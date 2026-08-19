variable "email_notification" {
  description = "Adresse email qui recevra les notifications du pipeline"
  type        = string
}

# --- Le "haut-parleur" SNS ---
resource "aws_sns_topic" "pipeline_notifications" {
  name = "${var.project_name}-pipeline-notifications"
}

# --- Ton adresse email, abonnee a ce haut-parleur ---
resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.pipeline_notifications.arn
  protocol  = "email"
  endpoint  = var.email_notification
}

# --- Regle EventBridge : "quand le pipeline change d'etat (succes/echec),
# previens le haut-parleur SNS" ---
resource "aws_cloudwatch_event_rule" "pipeline_state_change" {
  name = "${var.project_name}-pipeline-state-change"

  event_pattern = jsonencode({
    source      = ["aws.codepipeline"]
    detail-type = ["CodePipeline Pipeline Execution State Change"]
    detail = {
      pipeline = [aws_codepipeline.main.name]
      state    = ["SUCCEEDED", "FAILED"]
    }
  })
}

resource "aws_cloudwatch_event_target" "sns" {
  rule = aws_cloudwatch_event_rule.pipeline_state_change.name
  arn  = aws_sns_topic.pipeline_notifications.arn
}

# --- Autorisation : EventBridge a le droit de publier sur ce topic SNS ---
resource "aws_sns_topic_policy" "allow_eventbridge" {
  arn = aws_sns_topic.pipeline_notifications.arn

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "events.amazonaws.com" }
      Action    = "sns:Publish"
      Resource  = aws_sns_topic.pipeline_notifications.arn
    }]
  })
}
