class ListsController < ApplicationController
  include BoardAccess

  def create
    board = Board.find(params[:board_id])
    require_board_member!(board)
    pos = (board.lists.maximum(:position) || -1) + 1
    list = board.lists.create!(title: params[:title].presence || 'Untitled', position: pos)
    render json: list, status: :created
  end

  def update
    list = List.find(params[:id])
    require_board_member!(list.board)
    list.update!(title: params[:title]) if params.key?(:title)
    render json: list
  end

  def move
    list = List.find(params[:id])
    board = list.board
    require_board_member!(board)
    new_pos = params[:position].to_i

    List.transaction do
      if new_pos > list.position
        board.lists.where(position: (list.position + 1)..new_pos).update_all('position = position - 1')
      else
        board.lists.where(position: new_pos..(list.position - 1)).update_all('position = position + 1')
      end
      list.update!(position: new_pos)
    end
    head :no_content
  end

  def destroy
    list = List.find(params[:id])
    require_board_member!(list.board)
    list.destroy!
    head :no_content
  end
end
