class AddStatusToListsAndSyncCards < ActiveRecord::Migration[7.1]
  # For SQLite we keep the default transactional behavior.

  def up
    # 1) Add column first (no index yet)
    add_column :lists, :status, :string

    # 2) Backfill list.status from title
    mapping = {
      'backlog'      => 'todo',
      'to do'        => 'todo',
      'todo'         => 'todo',
      'doing'        => 'in_progress',
      'in progress'  => 'in_progress',
      'qa'           => 'qa_review',
      'qa review'    => 'qa_review',
      'review'       => 'qa_review',
      'done'         => 'done',
      'blocked'      => 'blocked'
    }

    List.reset_column_information
    List.find_each do |l|
      key = l.title.to_s.downcase.strip
      status = mapping[key]
      l.update_columns(status: status) if status.present?
    end

    # 3) Deduplicate per board: only ONE list per status per board.
    Board.find_each do |b|
      groups = b.lists.where.not(status: nil).group_by(&:status)
      groups.each do |status, lists|
        next if lists.size <= 1

        # pick primary (lowest position then id)
        primary = lists.min_by { |x| [x.position || 0, x.id] }

        # move cards from duplicates into primary (append at end), then delete duplicates
        lists.reject { |x| x.id == primary.id }.each do |dup|
          last_pos = (primary.cards.maximum(:position) || -1) + 1
          dup.cards.order(:position, :id).each_with_index do |card, i|
            card.update_columns(list_id: primary.id, position: last_pos + i, status: status)
          end
          dup.destroy!  # remove the duplicate list
        end
      end
    end

    # 4) Sync card.status to their list.status (authoritative)
    List.includes(:cards).where.not(status: nil).find_each do |l|
      Card.where(list_id: l.id).update_all(status: l.status)
    end

    # 5) Add the uniqueness constraint AFTER cleanup
    add_index :lists, [:board_id, :status],
      unique: true,
      where: "status IS NOT NULL",
      name: "index_lists_on_board_id_status_unique",
      if_not_exists: true
  end

  def down
    # Drop index if present, then column
    remove_index :lists, name: "index_lists_on_board_id_status_unique" rescue nil
    remove_column :lists, :status
  end
end
