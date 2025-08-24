class AuthController < ApplicationController
  skip_before_action :authorize_request, only: %i[login signup]

  def login
    user = User.find_by(email: params[:email])
    if user&.authenticate(params[:password])
      render json: { token: encode_token(user_id: user.id) }
    else
      render json: { error: 'Invalid email or password' }, status: :unauthorized
    end
  end

  def signup
    user = User.create!(
      email: params[:email],
      password: params[:password],
      password_confirmation: params[:password_confirmation],
      first_name: params[:first_name],
      last_name: params[:last_name]
    )
    render json: { token: encode_token(user_id: user.id) }, status: :created
  end

  # Return current user (for "Assigned to me" etc.)
  def me
    render json: current_user.as_json(only: %i[id email first_name last_name])
  end
end
