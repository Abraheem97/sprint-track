class CommentReaction < ApplicationRecord
  belongs_to :card_comment
  belongs_to :user
  validates :emoji, presence: true
  validates :user_id, uniqueness: { scope: [:card_comment_id, :emoji] }
end
