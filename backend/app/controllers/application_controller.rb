class ApplicationController < ActionController::API
  before_action :authorize_request

  private

  def encode_token(payload)
    JWT.encode(payload, secret_key)
  end

  def decoded_token
    auth_header = request.headers['Authorization']
    return nil unless auth_header&.start_with?('Bearer ')
    token = auth_header.split(' ').last
    JWT.decode(token, secret_key, true, algorithm: 'HS256')
  rescue JWT::DecodeError
    nil
  end

  def current_user
    return @current_user if defined?(@current_user)
    claims = decoded_token&.first
    @current_user = claims ? User.find_by(id: claims['user_id']) : nil
  end

  def authorize_request
    render json: { error: 'Unauthorized' }, status: :unauthorized unless current_user
  end

  def secret_key
    ENV['JWT_SECRET'].presence ||
      (Rails.application.credentials.dig(:jwt, :secret) rescue nil) ||
      Rails.application.secret_key_base ||
      'dev-insecure-jwt-secret'
  end
end
