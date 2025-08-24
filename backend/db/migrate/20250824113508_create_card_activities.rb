class CreateCardActivities < ActiveRecord::Migration[7.2]
  def change
    create_table :card_activities do |t|
      t.string :action, null: false
      t.json :metadata
      t.references :card, null: false, foreign_key: true
      t.references :user, foreign_key: true
      t.timestamps
    end
  end
end
