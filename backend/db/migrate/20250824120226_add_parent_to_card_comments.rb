class AddParentToCardComments < ActiveRecord::Migration[7.2]
  def change
    add_reference :card_comments, :parent, foreign_key: { to_table: :card_comments }
  end
end
