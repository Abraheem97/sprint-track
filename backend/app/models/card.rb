class Card < ApplicationRecord
  belongs_to :list
  belongs_to :assignee, class_name: 'User', optional: true

  has_many :card_comments, dependent: :destroy
  has_many :card_activities, -> { order(created_at: :desc) }, dependent: :destroy

  # If you enabled attachments earlier
  include ActiveStorage::Attached::Model
  has_many_attached :attachments

  STATUSES   = %w[todo in_progress qa_review done blocked].freeze
  PRIORITIES = %w[low medium high urgent].freeze

  validates :title, presence: true
  validates :position, numericality: { only_integer: true }, allow_nil: true
  validates :priority, inclusion: { in: PRIORITIES }, allow_nil: true
  validates :status, inclusion: { in: STATUSES }, allow_nil: true

  before_validation :sync_status_from_list

  before_create :ensure_slug

  private

  def sync_status_from_list
    self.status = list&.status if list_id_changed? || status.blank?
  end

  def ensure_slug
    self.slug ||= "#{SecureRandom.hex(4)}-#{title.to_s.parameterize}"
  end
end
