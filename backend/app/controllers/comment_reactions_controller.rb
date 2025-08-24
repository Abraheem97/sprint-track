class CommentReactionsController < ApplicationController
  include BoardAccess

  def create
    comment = CardComment.find(params[:comment_id])
    require_board_member!(comment.card.list.board)
    emoji = params[:emoji].to_s.presence || '👍'
    existing = comment.comment_reactions.find_by(user: current_user, emoji: emoji)
    if existing
      existing.destroy!
    else
      comment.comment_reactions.create!(user: current_user, emoji: emoji)
    end
    # Return fresh summary
    reactions = comment.comment_reactions.group(:emoji).pluck(:emoji, Arel.sql('COUNT(*)')).to_h
    mine = comment.comment_reactions.where(user_id: current_user.id).pluck(:emoji)
    render json: { reactions: reactions.transform_values { |count| { count: count, mine: false } }.merge(
      mine.index_with { |e| { count: reactions[e] || 0, mine: true } }
    )}
  end
end
