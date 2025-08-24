class Board < ApplicationRecord
  belongs_to :creator, class_name: 'User', optional: true

  has_many :lists, -> { order(:position) }, dependent: :destroy
  has_many :cards, through: :lists

  has_many :board_users, dependent: :destroy
  has_many :users, through: :board_users

  has_many :messages, dependent: :destroy

  validates :title, presence: true
end
