class CardActivity < ApplicationRecord
  belongs_to :card
  belongs_to :user, optional: true
  validates :action, presence: true
end
