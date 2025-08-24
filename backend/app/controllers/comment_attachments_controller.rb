class CommentAttachmentsController < ApplicationController
  include BoardAccess

  def create
    comment = CardComment.find(params[:comment_id])
    require_board_member!(comment.card.list.board)
    Array.wrap(params[:files]).each { |f| comment.attachments.attach(f) }
    render json: comment.attachments.map { |a| blob_json(a) }, status: :created
  end

  private
  def blob_json(att)
    { id: att.id, filename: att.filename.to_s, byte_size: att.byte_size, content_type: att.content_type,
      url: rails_blob_url(att, host: ENV.fetch('HOST_URL', 'http://localhost:3001')) }
  end
end
