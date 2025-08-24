class Message < ApplicationRecord
  belongs_to :board
  belongs_to :user

  validates :body, presence: true

  after_create_commit :broadcast_message

  private

  # Broadcasts the newly created message to all subscribers of the
  # board's ActionCable channel. The payload includes the message
  # body and user information so clients can render it immediately.
  def broadcast_message
    BoardChannel.broadcast_to(board, {
      type: 'message',
      message: {
        id: id,
        body: body,
        user: { id: user.id, email: user.email },
        created_at: created_at.iso8601
      }
    })
  end
end
