module BoardAccess
  extend ActiveSupport::Concern

  private

  def require_board_member!(board)
    ok = (board.creator_id == current_user.id) || board.users.exists?(id: current_user.id)
    render(json: { error: 'Forbidden' }, status: :forbidden) unless ok
  end
end
