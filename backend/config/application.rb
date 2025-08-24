# config/application.rb
require_relative "boot"

require "rails"
# ... your other railties ...
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "active_storage/engine"   # ✅ add this line
require "action_controller/railtie"
require "action_mailer/railtie"
require "action_cable/engine"
# require "sprockets/railtie"     # not needed for API-only
# require "rails/test_unit/railtie"

Bundler.require(*Rails.groups)

module KanbanChatApp
  class Application < Rails::Application
    config.load_defaults 7.2
    config.api_only = true
  end
end
