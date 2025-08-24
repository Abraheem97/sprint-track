class CardAttachmentsController < ApplicationController
  include BoardAccess

  def create
    card = Card.find(params[:card_id])
    require_board_member!(card.list.board)
    Array.wrap(params[:files]).each { |f| card.attachments.attach(f) }
    render json: card.attachments.map { |a| blob_json(a) }, status: :created
  end

  def destroy
    card = Card.find(params[:card_id])
    require_board_member!(card.list.board)
    att = card.attachments.find(params[:id])
    att.purge
    head :no_content
  end

  private

  def blob_json(att)
    { id: att.id, filename: att.filename.to_s, byte_size: att.byte_size, content_type: att.content_type,
      url: rails_blob_url(att, host: ENV.fetch('HOST_URL', 'http://localhost:3001')) }
  end
end
