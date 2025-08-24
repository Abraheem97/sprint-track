class CreateCards < ActiveRecord::Migration[7.1]
  def change
    create_table :cards do |t|
      t.string :title, null: false
      t.text :description
      t.references :list, null: false, foreign_key: true
      t.integer :position, null: false, default: 0
      t.datetime :due_date
      t.string :label
      t.references :assignee, foreign_key: { to_table: :users }
      t.timestamps
    end
  end
end
