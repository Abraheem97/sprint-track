module ApplicationCable
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      token = request.params['token']
      self.current_user = identify_from_token(token)
    end

    private

    def identify_from_token(token)
      return nil if token.blank?
      begin
        claims = JWT.decode(token, secret_key, true, algorithm: 'HS256').first
        User.find_by(id: claims['user_id'])
      rescue
        nil
      end
    end

    def secret_key
      ENV['JWT_SECRET'].presence ||
        (Rails.application.credentials.dig(:jwt, :secret) rescue nil) ||
        Rails.application.secret_key_base ||
        'dev-insecure-jwt-secret'
    end
  end
end
