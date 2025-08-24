class CreateCardComments < ActiveRecord::Migration[7.2]
  def change
    create_table :card_comments do |t|
      t.text :body, null: false
      t.references :card, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.timestamps
    end
  end
end
