<?php
$username = $_POST['username'] ?? '';
if($username == 'admin') { header("Location: admin/index.php"); }
else if ($username == 'guru') { header("Location: guru/index.html"); }
else { header("Location: siswa/index.html"); }
exit();
?>