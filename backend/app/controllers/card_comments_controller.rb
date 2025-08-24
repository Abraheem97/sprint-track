class CardCommentsController < ApplicationController
  include BoardAccess

  def index
    card = Card.find(params[:card_id])
    require_board_member!(card.list.board)
    comments = card.card_comments.includes(:user, :comment_reactions, attachments_attachments: :blob).order(:created_at)
    render json: comments.map { |c| serialize_comment(c) }
  end

  def create
    card = Card.find(params[:card_id])
    require_board_member!(card.list.board)
    comment = card.card_comments.create!(user: current_user, body: params[:body].to_s, parent_id: params[:parent_id])
    CardActivity.create!(card: card, user: current_user, action: "commented", metadata: {})
    render json: serialize_comment(comment), status: :created
  end

  private

  def serialize_comment(c)
    reactions = c.comment_reactions.group(:emoji).pluck(:emoji, Arel.sql('COUNT(*)')).to_h
    mine = c.comment_reactions.where(user_id: current_user.id).pluck(:emoji)
    {
      id: c.id,
      body: c.body,
      parent_id: c.parent_id,
      created_at: c.created_at,
      user: c.user.as_json(only: %i[id email first_name last_name]),
      reactions: reactions.transform_values { |count| { count: count, mine: false } }.merge(
        mine.index_with { |e| { count: reactions[e] || 0, mine: true } }
      ),
      attachments: c.attachments.map { |a| blob_json(a) }
    }
  end

  def blob_json(att)
    {
      id: att.id,
      filename: att.filename.to_s,
      byte_size: att.byte_size,
      content_type: att.content_type,
      url: rails_blob_url(att, host: ENV.fetch('HOST_URL', 'http://localhost:3001'))
    }
  end
end
