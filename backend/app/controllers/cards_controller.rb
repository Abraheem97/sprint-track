class CardsController < ApplicationController
  include BoardAccess

  def show
    card = Card.find(params[:id])
    require_board_member!(card.list.board)
    render json: serialize_card(card)
  end

  def create
    list = List.find(params[:list_id])
    require_board_member!(list.board)
    pos = (list.cards.maximum(:position) || -1) + 1
    card = list.cards.create!(title: params[:title], position: pos) # status auto from list
    activity = CardActivity.create!(card: card, user: current_user, action: "created", metadata: { list_id: list.id })
    broadcast_activity(list.board, card, activity)
    render json: serialize_card(card), status: :created
  end

  def update
    card = Card.find(params[:id])
    board = card.list.board
    require_board_member!(board)

    # If someone tries to set a status directly, interpret as a move to that column.
    if params.key?(:status)
      target_list = board.lists.find_by!(status: params[:status])
      return move_to_list(card, target_list, params[:position])
    end

    before = card.attributes.slice('title','description','priority','assignee_id','due_date','story_points')
    card.update!(card_params)
    after = card.attributes.slice('title','description','priority','assignee_id','due_date','story_points')
    changes = before.keys.each_with_object({}) { |k,h| h[k] = [before[k], after[k]] if before[k] != after[k] }
    activity = CardActivity.create!(card: card, user: current_user, action: "updated", metadata: changes.presence || {})
    broadcast_activity(board, card, activity)
    render json: serialize_card(card)
  end

  def move
    card = Card.find(params[:id])
    board = card.list.board
    require_board_member!(board)

    target_list = params[:list_id] ? List.find(params[:list_id]) : card.list
    target_pos  = params[:position].to_i

    move_to_list(card, target_list, target_pos)
  end

  def destroy
    card = Card.find(params[:id])
    require_board_member!(card.list.board)
    activity = CardActivity.create!(card: card, user: current_user, action: "deleted", metadata: {})
    broadcast_activity(card.list.board, card, activity)
    card.destroy!
    head :no_content
  end

  private

  def move_to_list(card, target_list, target_pos)
    from_list = card.list
    board = from_list.board
    require_board_member!(board)

    Card.transaction do
      from_list.cards.where('position > ?', card.position).update_all('position = position - 1')
      target_list.cards.where('position >= ?', target_pos).update_all('position = position + 1')
      card.update!(list: target_list, position: target_pos, status: target_list.status)
    end
    meta = {
      from_list_id: from_list.id,
      to_list_id: target_list.id,
      position: target_pos
    }
    if from_list.status != target_list.status
      meta[:status] = [from_list.status, target_list.status]
    end

    activity = CardActivity.create!(card: card, user: current_user, action: "moved", metadata: meta)
    broadcast_activity(board, card, activity)
    render json: serialize_card(card)
  end

  def broadcast_activity(board, card, activity)
    BoardChannel.broadcast_to(board, {
      type: 'activity_created',
      card_id: card.id,
      activity: activity.as_json(include: { user: { only: %i[id email first_name last_name] } })
    })
  end

  def card_params
    params.permit(:title, :description, :priority, :assignee_id, :due_date, :story_points)
  end

  def serialize_card(card)
    {
      id: card.id,
      title: card.title,
      description: card.description,
      status: card.status,
      priority: card.priority,
      assignee_id: card.assignee_id,
      due_date: card.due_date,
      story_points: card.story_points,
      slug: card.slug,
      list_id: card.list_id,
      attachments: (card.attachments || []).map { |a|
        {
          id: a.id,
          filename: a.filename.to_s,
          byte_size: a.byte_size,
          content_type: a.content_type,
          url: rails_blob_url(a, host: ENV.fetch('HOST_URL', 'http://localhost:3001'))
        }
      }
    }
  end
end
