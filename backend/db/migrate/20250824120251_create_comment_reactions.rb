class CreateCommentReactions < ActiveRecord::Migration[7.1]
  def change
    create_table :comment_reactions do |t|
      t.string :emoji, null: false
      t.references :card_comment, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.timestamps
    end
    add_index :comment_reactions, [:card_comment_id, :user_id, :emoji], unique: true, name: 'idx_comment_reactions_unique'
  end
end
