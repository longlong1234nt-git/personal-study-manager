// Component hiển thị từng thẻ có chức năng lật
function FlashcardItem({ card, onDelete }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleDelete = (e) => {
    e.stopPropagation(); // Ngăn không cho sự kiện click lan ra (tránh bị lật thẻ khi ấn nút xóa)
    onDelete(card.card_id);
  };

  return (
    <Paper 
      variant="outlined" 
      onClick={handleFlip}
      sx={{ 
        p: 2, 
        display: 'flex', 
        justifyContent: 'space-between', 
        gap: 2, 
        cursor: 'pointer',
        transition: 'all 0.2s',
        bgcolor: isFlipped ? '#fff8e1' : '#fff', // Đổi màu nhẹ khi lật mặt sau
        '&:hover': { boxShadow: 2 }
      }}
    >
      <Box flex={1}>
        <Typography variant="caption" color="text.disabled" display="block" mb={0.5} textTransform="uppercase" fontSize={10}>
          {isFlipped ? 'Mặt sau (Back)' : 'Mặt trước (Front)'}
        </Typography>

        <Typography variant="subtitle1" fontWeight={isFlipped ? 400 : 600} color={isFlipped ? "text.primary" : "primary.main"} sx={{ whiteSpace: 'pre-wrap' }}>
          {isFlipped ? getBack(card) : getFront(card)}
        </Typography>

        {isFlipped && card.note && (
          <Typography variant="caption" color="text.secondary" display="block" mt={1} fontStyle="italic" sx={{ borderTop: '1px dashed #ccc', pt: 0.5 }}>
            Note: {card.note}
          </Typography>
        )}
      </Box>

      <Box display="flex" flexDirection="column" justifyContent="space-between" alignItems="center">
         <FlipCameraAndroidIcon color="action" fontSize="small" sx={{ opacity: 0.5 }} />
         
         <IconButton size="small" color="error" onClick={handleDelete}>
            <DeleteOutlineIcon fontSize="small" />
         </IconButton>
      </Box>
    </Paper>
  );
}