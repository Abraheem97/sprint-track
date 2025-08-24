class BoardUser < ApplicationRecord
  belongs_to :board
  belongs_to :user
  validates :role, inclusion: { in: %w[owner member] }, allow_nil: true
end
