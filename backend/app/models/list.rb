class List < ApplicationRecord
  STATUSES = %w[todo in_progress qa_review done blocked].freeze

  belongs_to :board
  has_many :cards, -> { order(:position) }, dependent: :destroy

  validates :title, presence: true
  validates :position, numericality: { only_integer: true }
  validates :status, inclusion: { in: STATUSES }, allow_nil: true
  validates :status, uniqueness: { scope: :board_id }, allow_nil: true

  before_validation :infer_status_from_title, if: -> { status.blank? && title.present? }

  private

  def infer_status_from_title
    key = title.to_s.downcase.strip
    mapping = {
      'backlog' => 'todo',
      'to do' => 'todo',
      'todo' => 'todo',
      'doing' => 'in_progress',
      'in progress' => 'in_progress',
      'qa' => 'qa_review',
      'qa review' => 'qa_review',
      'review' => 'qa_review',
      'done' => 'done',
      'blocked' => 'blocked'
    }
    self.status = mapping[key]
  end
end
