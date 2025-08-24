class CardActivitiesController < ApplicationController
  include BoardAccess

  def index
    card = Card.find(params[:card_id])
    require_board_member!(card.list.board)
    activities = card.card_activities.includes(:user).order(created_at: :desc)
    render json: activities.as_json(include: { user: { only: %i[id email first_name last_name] } })
  end
end
