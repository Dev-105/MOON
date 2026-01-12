 
<?php
include_once __DIR__ . '/../config/db.php';

class EvaluationModel
{
    public static function all($stage_id = null, $type = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_evaluations(NULL, ?, ?)");
        $stmt->execute([$stage_id, $type]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_evaluations(?, NULL, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $stage_id,
        $type,
        $note,
        $commentaire = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_evaluation(?, ?, ?, ?)
        ");
        return $stmt->execute([
            $stage_id,
            $type,
            $note,
            $commentaire
        ]) ? true : false;
    }

    public static function update(
        $id,
        $note = null,
        $commentaire = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_evaluation(?, ?, ?)
        ");
        return $stmt->execute([
            $id,
            $note,
            $commentaire
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_evaluation(?)");
        return $stmt->execute([$id]);
    }

    public static function getByStage($stage_id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL get_evaluations_stage(?)");
        $stmt->execute([$stage_id]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
?>