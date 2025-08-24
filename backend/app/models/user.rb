class User < ApplicationRecord
  has_secure_password

  # Ownership
  has_many :boards, foreign_key: :creator_id, inverse_of: :creator, dependent: :nullify

  # Board membership
  has_many :board_users, dependent: :destroy
  has_many :member_boards, through: :board_users, source: :board

  # Messages (board chat)
  has_many :messages, dependent: :destroy

  # Cards assigned to user
  has_many :assigned_cards, class_name: 'Card', foreign_key: :assignee_id, dependent: :nullify

  # Card interactions
  has_many :card_comments, dependent: :destroy
  has_many :card_activities, dependent: :nullify

  def display_name
    [first_name, last_name].compact_blank.join(' ').presence || email
  end
end
