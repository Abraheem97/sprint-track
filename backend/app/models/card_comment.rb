class CardComment < ApplicationRecord
  belongs_to :card
  belongs_to :user
  belongs_to :parent, class_name: 'CardComment', optional: true
  has_many :replies, class_name: 'CardComment', foreign_key: :parent_id, dependent: :destroy

  has_many :comment_reactions, dependent: :destroy
  has_many_attached :attachments  # <= NEW

  validates :body, presence: true
end
