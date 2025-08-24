class BoardsController < ApplicationController
  include BoardAccess

  def index
    boards = (current_user.boards + current_user.member_boards).uniq
    render json: boards
  end

  def show
    board = Board.includes(lists: :cards, users: []).find(params[:id])
    require_board_member!(board)
    render json: board.as_json(
      include: {
        users: { only: %i[id email first_name last_name] },
        lists: { include: :cards }
      }
    )
  end

  def create
    board = current_user.boards.create!(title: params[:title], description: params[:description])
    BoardUser.find_or_create_by!(user: current_user, board: board, role: 'owner')
    render json: board, status: :created
  end
end
