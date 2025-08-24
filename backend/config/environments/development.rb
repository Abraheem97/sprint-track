require "active_support/core_ext/integer/time"

Rails.application.configure do
  config.cache_classes = false
  config.eager_load = false
  config.consider_all_requests_local = true
  config.server_timing = true
  config.active_record.migration_error = :page_load
  config.active_record.verbose_query_logs = true

  config.action_cable.disable_request_forgery_protection = true
  config.action_cable.allowed_request_origins = [
    %r{\Ahttp://localhost:\d+\z},
    %r{\Ahttp://127\.0\.0\.1:\d+\z},
    %r{\Ahttp://\[::1\]:\d+\z},
  ]
  config.action_cable.url = "ws://localhost:3000/cable"
  config.active_storage.service = :local
  Rails.application.routes.default_url_options[:host] = 'http://localhost:3000'
end
