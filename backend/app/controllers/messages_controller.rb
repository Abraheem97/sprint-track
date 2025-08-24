class MessagesController < ApplicationController
  include BoardAccess

  def index
    board = Board.find(params[:board_id])
    require_board_member!(board)
    messages = board.messages.includes(:user).order(:created_at)
    render json: messages.as_json(include: { user: { only: %i[id email first_name last_name] } })
  end

  def create
    board = Board.find(params[:board_id])
    require_board_member!(board)
    msg = board.messages.create!(user: current_user, body: params[:body].to_s)
    payload = { type: 'message_created', message: msg.as_json(include: { user: { only: %i[id email first_name last_name] } }) }
    BoardChannel.broadcast_to(board, payload)
    render json: msg, status: :created
  end
end
